import { createRoot } from "react-dom/client";

import "@fontsource-variable/rubik";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import { App } from "@/App";
import "@/index.css";
import { useLanguageStore } from "@/store/useLanguageStore";

const container = document.getElementById("root");
const root = createRoot(container!);

// The first render needs the texts of the chosen language.
const { preference, setPreference } = useLanguageStore.getState();
void setPreference(preference).then(() => root.render(<App />));
