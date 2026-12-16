export default async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const response = await route.fetch({ url: process.env.VISUAL_API + url.pathname + url.search });
    await route.fulfill({ response });
  });
};
