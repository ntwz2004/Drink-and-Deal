import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./pages/Home.tsx";
import Index from "./pages/Index.tsx";
import DiceGame from "./pages/DiceGame.tsx";
import WheelGame from "./pages/WheelGame.tsx";
import ShotRouletteGame from "./pages/ShotRouletteGame.tsx";
import BlackoutDeckGame from "./pages/BlackoutDeckGame.tsx";
import NotFound from "./pages/NotFound.tsx";
import { useViewportStabilizer } from "./hooks/useViewport.ts";

const App = () => {
  useViewportStabilizer();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/cards" element={<Index />} />
        <Route path="/dice" element={<DiceGame />} />
        <Route path="/wheel" element={<WheelGame />} />
        <Route path="/shots" element={<ShotRouletteGame />} />
        <Route path="/blackout" element={<BlackoutDeckGame />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
