import { useEffect } from "react";
import RoadmapPage from "@/features/roadmap/RoadmapPage";

const Index = () => {
  useEffect(() => {
    document.title = "Roadmapping Timeline – Modern Interactive Prototype";
  }, []);
  return (
    <RoadmapPage />
  );
};

export default Index;
