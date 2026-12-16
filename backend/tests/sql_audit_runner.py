"""Contabilidad anónima de rutas y respuestas; no guarda cuerpos ni JWT."""
from collections import Counter
import json
import os
from pathlib import Path
from unittest.mock import patch

from django.test.client import Client
from django.test.runner import DiscoverRunner
from django.urls import URLResolver, get_resolver


def route_inventory(patterns=None, prefix=''):
    for pattern in patterns if patterns is not None else get_resolver().url_patterns:
        route = prefix + str(pattern.pattern)
        if isinstance(pattern, URLResolver):
            yield from route_inventory(pattern.url_patterns, route)
        else:
            cls = getattr(pattern.callback, 'cls', None)
            methods = ([m.upper() for m in cls.http_method_names
                        if m not in ('head', 'options') and hasattr(cls, m)] if cls else [])
            yield {'route': '/' + route, 'methods': methods,
                   'view': pattern.callback.__module__ + '.' +
                           (cls.__name__ if cls else pattern.callback.__name__)}


class AuditRunner(DiscoverRunner):
    def run_tests(self, test_labels, **kwargs):
        self.responses = Counter()
        original = Client.request

        def observed(client, **request):
            response = original(client, **request)
            match = response.wsgi_request.resolver_match
            route = '/' + match.route if match else '(sin resolver)'
            authenticated = bool(response.wsgi_request.META.get('HTTP_AUTHORIZATION'))
            self.responses[(route, request.get('REQUEST_METHOD'), response.status_code, authenticated)] += 1
            return response

        with patch.object(Client, 'request', observed):
            return super().run_tests(test_labels, **kwargs)

    def suite_result(self, suite, result, **kwargs):
        target = os.environ.get('SASPEL_AUDIT_EVIDENCE')
        if target:
            data = {'tests_run': result.testsRun, 'failures': len(result.failures),
                    'errors': len(result.errors), 'skipped': len(result.skipped),
                    'expected_failures': len(result.expectedFailures),
                    'unexpected_successes': len(result.unexpectedSuccesses),
                    'failed_test_ids': [str(test) for test, _ in result.failures + result.errors],
                    'routes': list(route_inventory()),
                    'http_observations': [dict(route=r, method=m, status=s,
                                              authorization_header=a, requests=n)
                                          for (r, m, s, a), n in sorted(self.responses.items())]}
            Path(target).write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')
        return super().suite_result(suite, result, **kwargs)
