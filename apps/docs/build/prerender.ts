type PrerenderedPage = { page: { path: string }; html: string };

const ERRORED_BOUNDARY = '<!--$!-->';

export const refuseFailedRender = ({ page, html }: PrerenderedPage): void => {
  if (html.includes(ERRORED_BOUNDARY)) {
    throw new Error(
      `[docs] ${page.path} failed to render; see the error above.`,
    );
  }
};
