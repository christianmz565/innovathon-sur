import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Link, Route, Switch } from "wouter";
import "./index.css";
import { PadrinoMobilePage } from "./pages/PadrinoMobilePage";
import { ProductorControlPage } from "./pages/ProductorControlPage";
import { SelloProvenancePage } from "./pages/SelloProvenancePage";

const ProjectorPage = lazy(() =>
  import("./pages/ProjectorPage").then((module) => ({
    default: module.ProjectorPage,
  })),
);

function ProjectorLoadingFallback() {
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#151913] text-[#f8f4ea]">
      <div className="font-display text-base font-extrabold tracking-tight text-amber-300">
        SURKO · Valle de Tambo 3D
      </div>
      <p className="mt-2 text-xs text-[#dfd4bd]/75">Cargando 200 Surcos interactivos...</p>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#151913] px-4 text-center text-[#f8f4ea]">
      <h1 className="font-display text-2xl font-bold">Ruta no encontrada en Surko</h1>
      <p className="mt-2 text-sm text-[#dfd4bd]/80">
        Elige una de las vistas sincronizadas de la Campaña:
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-[#2d6a4f] px-4 py-2.5 text-sm font-bold text-[#f8f4ea]"
        >
          Vista Campo 3D
        </Link>
        <Link
          href="/unirse"
          className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-[#151913]"
        >
          Soy Padrino
        </Link>
        <Link
          href="/productor"
          className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-[#f8f4ea]"
        >
          Soy Productor
        </Link>
        <Link
          href="/sello/S-002"
          className="rounded-xl border border-emerald-400/35 px-4 py-2.5 text-sm font-bold text-emerald-200"
        >
          Sello de Origen
        </Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <Switch>
      <Route path="/">
        {() => (
          <Suspense fallback={<ProjectorLoadingFallback />}>
            <ProjectorPage />
          </Suspense>
        )}
      </Route>
      <Route path="/unirse" component={PadrinoMobilePage} />
      <Route path="/productor" component={ProductorControlPage} />
      <Route path="/sello/:code" component={SelloProvenancePage} />
      <Route>{() => <NotFoundPage />}</Route>
    </Switch>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found in index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
