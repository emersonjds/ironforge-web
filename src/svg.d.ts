// svg.d.ts
// SVGR (configurado em next.config.ts) transforma cada *.svg num componente React
// exportado como DEFAULT. Tipamos o default como componente para casar com o uso
// real do projeto (`import Icon from "./x.svg"` → `<Icon className=... />`).
declare module "*.svg" {
  import * as React from "react";

  const ReactComponent: React.FC<
    React.SVGProps<SVGSVGElement> & { title?: string }
  >;
  export default ReactComponent;
}
