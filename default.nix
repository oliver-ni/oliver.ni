{ buildNpmPackage, importNpmLock }:

buildNpmPackage {
  pname = "oliver.ni";
  version = "1.0.0";

  src = ./.;

  npmDeps = importNpmLock { npmRoot = ./.; };
  npmConfigHook = importNpmLock.npmConfigHook;

  env.ASTRO_TELEMETRY_DISABLED = "1";

  installPhase = ''
    mkdir -p "$out"
    cp -r dist/* "$out"
  '';
}
