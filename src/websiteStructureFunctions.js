import { getStorage, ref, uploadString } from "firebase/storage";
import { writeBatch, doc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

const storage = getStorage();

export function getProjectStorageBasePath(websiteId) {
  return `kairos-client-projects/${websiteId}`;
}

export function getProjectFilePath(websiteId, relativePath) {
  return `${getProjectStorageBasePath(websiteId)}/${relativePath}`;
}

function getFileName(relativePath) {
  const parts = relativePath.split("/");
  return parts[parts.length - 1] || "";
}

function getDirectory(relativePath) {
  const parts = relativePath.split("/");
  parts.pop();
  return parts.join("/") || "";
}

function getExtension(fileName) {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

function getLanguageFromExtension(extension) {
  if (extension === "js" || extension === "jsx") return "javascript";
  if (extension === "css") return "css";
  if (extension === "json") return "json";
  return "text";
}

function getFileRole(relativePath) {
  if (relativePath === "src/main.js" || relativePath === "src/main.jsx") return "entry";
  if (relativePath === "src/App.js" || relativePath === "src/App.jsx") return "app";
  if (relativePath.includes("/pages/")) return "page";
  if (relativePath.includes("/components/")) {
    if (relativePath.endsWith(".keep")) return "placeholder";
    return "component";
  }
  if (relativePath.includes("/helpers/")) return "helper";
  if (relativePath.includes("/styles/")) return "style";
  if (relativePath.includes("/firebase/")) return "config";
  return "unknown";
}

function isEditableFile(relativePath) {
  return !relativePath.endsWith(".keep");
}

function makeFileId(relativePath) {
  return relativePath.replace(/[/.]/g, "_");
}

function buildFileManifest(file) {
  const name = getFileName(file.relativePath);
  const directory = getDirectory(file.relativePath);
  const extension = getExtension(name);
  const language = getLanguageFromExtension(extension);
  const fileRole = getFileRole(file.relativePath);

  return {
    fileId: makeFileId(file.relativePath),
    name,
    relativePath: file.relativePath,
    fullPath: file.fullPath,
    directory,
    extension,
    language,
    fileRole,
    editable: isEditableFile(file.relativePath),
    contentType: file.contentType,
    sizeEstimate: file.content.length,
    status: "active",
  };
}

export function getStarterProjectFiles(websiteId) {
  return [
    {
      relativePath: "src/main.jsx",
      content: `
        import React from "react";
        import ReactDOM from "react-dom/client";
        import App from "./App";
        import "./styles/globals.css";

        ReactDOM.createRoot(document.getElementById("root")).render(
          <React.StrictMode>
            <App />
          </React.StrictMode>
        );`,
      contentType: "text/plain",
    },
    {
      relativePath: "src/App.jsx",
      content: `
        import Home from "./pages/Home";

        export default function App() {
          return <Home />;
        }`,
      contentType: "text/plain",
    },
    {
      relativePath: "src/firebase/firebaseConfig.js",
      content: `
        import { initializeApp, getApps, getApp } from "firebase/app";
        import { getFirestore } from "firebase/firestore";

        const firebaseConfig = {
          apiKey: "AIzaSyCH4V1jaeh8lMdAk6rXcbEWIAvRtJo5iGk",
          authDomain: "bakayise-kairos.firebaseapp.com",
          projectId: "bakayise-kairos",
          storageBucket: "bakayise-kairos.firebasestorage.app",
          messagingSenderId: "1045999628376",
          appId: "1:1045999628376:web:f375fd283ef77544145a2d",
          measurementId: "G-MVCMJ7JW02"
        };

        const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
        const db = getFirestore(app);

        export { app, db };
        export default firebaseConfig;`,
      contentType: "text/plain",
    },
    {
      relativePath: "src/pages/Home.jsx",
      content: `
        export default function HomePage() {
          return (
            <div className="min-h-screen bg-white text-slate-900">
              <main className="px-6 py-20">
                <section className="mx-auto max-w-5xl">
                  <h1 className="text-4xl font-bold tracking-tight">
                    Welcome to Kairos
                  </h1>
                  <p className="mt-4 text-lg text-slate-600">
                    Your AI-powered website and app builder.
                  </p>
                </section>
              </main>
            </div>
          );
        }`,
      contentType: "text/plain",
    },
    {
      relativePath: "src/components/.keep",
      content: `placeholder`,
      contentType: "text/plain",
    },
    {
      relativePath: "src/helpers/helpers.js",
      content: `
        export function classNames(...classes) {
          return classes.filter(Boolean).join(" ");
        }`,
      contentType: "text/plain",
    },
    {
      relativePath: "src/styles/globals.css",
      content: `
        @tailwind base;
        @tailwind components;
        @tailwind utilities;

        /* Better box model for all elements */
        *,
        *::before,
        *::after {
          box-sizing: border-box;
        }

        /* Remove default margins */
        * {
          margin: 0;
        }

        /* Prevent layout shift when scrollbar appears */
        html {
          scrollbar-gutter: stable;
        }

        html:focus-within {
          scroll-behavior: smooth;
        }

        body {
          min-height: 100vh;
          text-rendering: optimizeLegibility;
          -webkit-font-smoothing: antialiased;
          line-height: 1.5;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
            Helvetica, Arial, sans-serif;
          background-color: #ffffff;
          color: #0f172a;
        }

        img,
        picture,
        video,
        canvas,
        svg {
          display: block;
          max-width: 100%;
        }

        input,
        button,
        textarea,
        select {
          font: inherit;
        }

        textarea {
          overflow: auto;
        }

        p,
        h1,
        h2,
        h3,
        h4,
        h5,
        h6 {
          overflow-wrap: break-word;
        }

        body {
          word-break: break-word;
        }

        #root {
          isolation: isolate;
          min-height: 100vh;
        }`,
      contentType: "text/css",
    },
  ].map((file) => ({
    ...file,
    fullPath: getProjectFilePath(websiteId, file.relativePath),
  }));
}

export async function createProjectFileStructure({ websiteId, userId }) {
  const files = getStarterProjectFiles(websiteId);

  for (const file of files) {
    const fileRef = ref(storage, file.fullPath);
    await uploadString(fileRef, file.content, "raw", {
      contentType: file.contentType,
    });
  }

  const batch = writeBatch(db);

  for (const file of files) {
    const manifest = buildFileManifest(file);
    const fileDocRef = doc(db, "workspaces", userId,"websites", websiteId, "files", manifest.fileId);

    batch.set(fileDocRef, {
      ...manifest,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();

  return {
    success: true,
    websiteId,
    basePath: getProjectStorageBasePath(websiteId),
    filesCreated: files.map((f) => f.fullPath),
    manifestCreated: files.map((f) => makeFileId(f.relativePath)),
  };
}