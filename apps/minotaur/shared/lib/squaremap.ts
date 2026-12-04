/**
 * The embedded map is the LiveAtlas frontend of squaremap
 * (`https://map.fasberry.fun`). It reads its state from
 * `#<world>;<map>;<x>,<y>,<z>;<zoom>`; an empty map segment falls back to the
 * default map of that world.
 */

type SquaremapLocation = {
  world: string
  x: number
  y: number
  z: number
}

/**
 * Squaremap ids worlds by dimension, not by the Bukkit world folder the API
 * reports, so a custom world name still maps to `minecraft_overworld` and
 * friends. An unknown world makes LiveAtlas fall back to the default one while
 * keeping the coordinates.
 */
export function squaremapWorldId(world: string) {
  const name = world.toLowerCase()

  if (name.includes("nether")) return "minecraft_the_nether"
  if (name.includes("end")) return "minecraft_the_end"

  return "minecraft_overworld"
}

export function squaremapHash(location: SquaremapLocation, zoom = 2) {
  const world = squaremapWorldId(location.world)
  const coords = [location.x, location.y, location.z].map(Math.round).join(",")

  return `#${world};;${coords};${zoom}`
}
