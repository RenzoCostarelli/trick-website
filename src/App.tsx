import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";

import { Header } from "@/components/Header";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Home } from "@/pages/Home";

// Lazy-loaded so the Sanity Studio bundle never ships to visitors of the public site.
const StudioPage = lazy(() =>
  import("@/pages/Studio").then((module) => ({ default: module.StudioPage })),
);

function SiteLayout() {
  return (
    <SmoothScroll>
      <Header />
      <Home />
    </SmoothScroll>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<SiteLayout />} />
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
