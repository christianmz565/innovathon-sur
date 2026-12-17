{
  description = "A flake";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs?ref=nixos-26.11";
    nixpkgs-unstable.url = "github:nixos/nixpkgs?ref=nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    {
      nixpkgs,
      nixpkgs-unstable,
      flake-utils,
      ...
    }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs {
          inherit system;
          config.allowUnfree = true;
        };
        unstable = import nixpkgs-unstable {
          inherit system;
          config.allowUnfree = true;
        };
        shellPkgs = pkgs.lib.flatten [
          (with pkgs; [
            bun
          ])
          (with unstable; [
          ])
        ];
      in
      {
        devShells.default = pkgs.mkShell {
          packages = shellPkgs;
          shellHook = "";
          env = {
          };
          buildInputs = [ pkgs.bashInteractive ];
        };
      }
    );
}
