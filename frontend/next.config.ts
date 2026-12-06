import type { NextConfig } from "next"

// Pin the root so a lockfile higher up on this machine is not picked up
const config: NextConfig = { turbopack: { root: import.meta.dirname } }

export default config
