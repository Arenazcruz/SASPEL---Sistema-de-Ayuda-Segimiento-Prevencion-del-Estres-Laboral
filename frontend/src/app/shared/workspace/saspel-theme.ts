import { definePreset } from '@primeuix/themes';
import AuraBase from '@primeuix/themes/aura/base';

import button from '@primeuix/themes/aura/button';
import checkbox from '@primeuix/themes/aura/checkbox';
import datatable from '@primeuix/themes/aura/datatable';
import datepicker from '@primeuix/themes/aura/datepicker';
import dialog from '@primeuix/themes/aura/dialog';
import inputtext from '@primeuix/themes/aura/inputtext';
import menu from '@primeuix/themes/aura/menu';
import message from '@primeuix/themes/aura/message';
import paginator from '@primeuix/themes/aura/paginator';
import progressbar from '@primeuix/themes/aura/progressbar';
import select from '@primeuix/themes/aura/select';
import skeleton from '@primeuix/themes/aura/skeleton';
import textarea from '@primeuix/themes/aura/textarea';
import tag from '@primeuix/themes/aura/tag';
import tooltip from '@primeuix/themes/aura/tooltip';

export const SaspelTheme = definePreset(AuraBase, {
  components: {
    button,
    checkbox,
    datatable,
    datepicker,
    dialog,
    inputtext,
    menu,
    message,
    paginator,
    progressbar,
    select,
    skeleton,
    textarea,
    tag,
    tooltip,
  },
  semantic: {
    primary: {
      50: '#edf7ef',
      100: '#d8efde',
      200: '#b3dfc0',
      300: '#80c796',
      400: '#49a768',
      500: '#007534',
      600: '#00662f',
      700: '#00562a',
      800: '#124529',
      900: '#113824',
      950: '#082416',
    },
    focusRing: { width: '3px', style: 'solid', color: '#00642f', offset: '2px' },
    formField: { borderRadius: '7px', paddingX: '.75rem', paddingY: '.65rem' },
    colorScheme: {
      light: {
        primary: {
          color: '#007534',
          contrastColor: '#ffffff',
          hoverColor: '#005a29',
          activeColor: '#094825',
        },
        highlight: {
          background: '#e4f1e8',
          focusBackground: '#d5eadb',
          color: '#123f2c',
          focusColor: '#123f2c',
        },
        formField: {
          background: '#ffffff',
          borderColor: '#78887c',
          hoverBorderColor: '#286243',
          focusBorderColor: '#007534',
          color: '#1c3026',
          placeholderColor: '#526357',
          disabledBackground: '#eaede8',
          disabledColor: '#59665c',
        },
        content: {
          background: '#ffffff',
          borderColor: '#d7e1da',
          color: '#1c3026',
          hoverBackground: '#eef4ef',
          hoverColor: '#123f2c',
        },
      },
    },
  },
});

export const spanish = {
  firstDayOfWeek: 1,
  dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  dayNamesMin: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
  monthNames: [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ],
  monthNamesShort: [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ],
  today: 'Hoy',
  clear: 'Limpiar',
  emptyMessage: 'Sin registros',
  emptyFilterMessage: 'Sin coincidencias',
  selectionMessage: '{0} opciones seleccionadas',
  aria: {
    close: 'Cerrar',
    previous: 'Anterior',
    next: 'Siguiente',
    firstPageLabel: 'Primera página',
    lastPageLabel: 'Última página',
    nextPageLabel: 'Siguiente',
    prevPageLabel: 'Anterior',
    pageLabel: 'Página {page}',
    chooseDate: 'Elegir fecha',
    prevMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    prevYear: 'Año anterior',
    nextYear: 'Año siguiente',
  },
};
