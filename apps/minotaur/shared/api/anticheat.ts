import { client } from "@/shared/lib/client-wrapper"

/** Anticheat flags, typed from the OpenAPI contract. */
export type GrimFlag = ExtractApiData<"getPrivatedAnticheatFlags">["data"][number]
export type GrimSummaryRow = ExtractApiData<"getPrivatedAnticheatSummary">["data"][number]
export type GrimFlagQuery = NonNullable<ExtractApiParams<"getPrivatedAnticheatFlags">["query"]>

export const listGrimFlags = async (query: GrimFlagQuery): Promise<GrimFlag[]> =>
  client.get("/privated/anticheat/flags", { params: { query } })

export const grimSummary = async (hours: number): Promise<GrimSummaryRow[]> =>
  client.get("/privated/anticheat/summary", { params: { query: { hours } } })

export type GrimAction = "kick" | "ban" | "exempt"
export type GrimActionBody = ExtractApiBody<"postPrivatedAnticheatAction">["content"]["application/json"]

export const runGrimAction = async (body: GrimActionBody): Promise<void> => {
  await client.post("/privated/anticheat/action", { json: body })
}
