import { describe, expect, it } from "vitest"
import { squaremapHash, squaremapWorldId } from "./squaremap"

describe("squaremapWorldId", () => {
	it("maps custom world names by dimension", () => {
		expect(squaremapWorldId("Offenburg")).toBe("minecraft_overworld")
		expect(squaremapWorldId("world_nether")).toBe("minecraft_the_nether")
		expect(squaremapWorldId("world_the_end")).toBe("minecraft_the_end")
	})

	it("ignores case", () => {
		expect(squaremapWorldId("NETHER")).toBe("minecraft_the_nether")
	})
})

describe("squaremapHash", () => {
	it("builds the LiveAtlas anchor with rounded coordinates", () => {
		expect(squaremapHash({ world: "Offenburg", x: 478.4, y: 64.6, z: -2688.2 }))
			.toBe("#minecraft_overworld;;478,65,-2688;2")
	})

	it("keeps the requested zoom", () => {
		expect(squaremapHash({ world: "world", x: 0, y: 0, z: 0 }, 4))
			.toBe("#minecraft_overworld;;0,0,0;4")
	})
})
