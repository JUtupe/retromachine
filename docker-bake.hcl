# Both production images in one build: they share the installed dependencies and
# the rest runs in parallel. `docker buildx bake` builds them as `:dev`.

variable "TAG" {
  default = "dev"
}

variable "REVISION" {
  default = ""
}

group "default" {
  targets = ["api", "web"]
}

target "image" {
  labels = {
    "org.opencontainers.image.source"   = "https://github.com/JUtupe/retromachine"
    "org.opencontainers.image.version"  = TAG
    "org.opencontainers.image.revision" = REVISION
  }
}

target "api" {
  inherits = ["image"]
  target   = "retro-api"
  tags     = ["ghcr.io/jutupe/retromachine-api:${TAG}"]
}

target "web" {
  inherits = ["image"]
  target   = "retro-web"
  tags     = ["ghcr.io/jutupe/retromachine-web:${TAG}"]
  args = {
    APP_VERSION = TAG == "dev" ? "" : TAG
  }
}
