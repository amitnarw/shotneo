import { RouterProvider } from "react-router";
import { createAppBrowserRouter } from "./router";

// One browser router per tab, created on first render so importing this
// module never touches `window` (the prerender bundle imports the route
// table from router.tsx, not this file).
let router: ReturnType<typeof createAppBrowserRouter> | undefined;

export default function App() {
  router ??= createAppBrowserRouter();
  return <RouterProvider router={router} />;
}
