import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";

import { SmoothScroll } from "@/components/SmoothScroll";
import { Home } from "@/pages/Home";

// The previous version of the site, kept reachable at /v2. Lazy-loaded so
// its sections don't ship to visitors of the current home page.
const HomeV2 = lazy(() =>
  import("@/pages/HomeV2").then((module) => ({ default: module.HomeV2 })),
);

// Lazy-loaded so the Sanity Studio bundle never ships to visitors of the public site.
const StudioPage = lazy(() =>
  import("@/pages/Studio").then((module) => ({ default: module.StudioPage })),
);

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <SmoothScroll>
            <Home />
          </SmoothScroll>
        }
      />
      <Route
        path="/v2"
        element={
          <Suspense fallback={null}>
            <HomeV2 />
          </Suspense>
        }
      />
      <Route
        path="/studio/*"
        element={
          <Suspense fallback={null}>
            <StudioPage />
          </Suspense>
        }
      />
    </Routes>
  );
}

export default App;
