import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const homeSource = fs.readFileSync(
  path.resolve(import.meta.dirname, "Home.tsx"),
  "utf8",
);

describe("seção de localização do CEED", () => {
  it("integra o mapa oficial do Google Maps com o endereço do CEED", () => {
    expect(homeSource).toContain("Rua Gervásio Ferreira, 158, Irajá, Rio de Janeiro, RJ");
    expect(homeSource).toContain("CEED_MAP_EMBED_URL");
    expect(homeSource).toContain("https://www.google.com/maps?q=");
    expect(homeSource).toContain("<iframe title={mapLabels.mapDescription}");
    expect(homeSource).toContain('loading="eager"');
  });

  it("mantém o mapa responsivo entre celular, tablet e telas amplas", () => {
    expect(homeSource).toContain('className="h-[19rem] w-full border-0 sm:h-[25rem] lg:h-[31rem]"');
    expect(homeSource).toContain("lg:grid-cols-[1.38fr_.62fr]");
    expect(homeSource).toContain("Traçar rota no Google Maps");
  });
});
