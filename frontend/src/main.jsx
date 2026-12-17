import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { store } from "@/store";
import { AppRouter } from "@/app/AppRouter";
import "./styles/tailwind.css";


createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AppRouter />
        <Toaster theme="dark" richColors position="top-right" />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
