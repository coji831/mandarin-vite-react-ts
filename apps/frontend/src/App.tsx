import { BrowserRouter } from "react-router-dom";
import MainRoutes from "./router/Router";
import { AuthProvider } from "./features/auth";
import { ScriptPreferenceSync } from "./features/script-preference";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScriptPreferenceSync />
        <MainRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
