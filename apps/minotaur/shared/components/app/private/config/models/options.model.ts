import { client } from "@/shared/lib/client-wrapper";
import { action } from "@reatom/framework";
import { createOptimisticMap } from "../../shared/models/factories/optimistic-map";
import { notifyAboutRestrictRole } from "../../shared/models/actions.model";

export type OptionsPayload = ExtractApiData<"getPrivatedOptionsList">["data"];
export type Option = OptionsPayload[number]

const optionMap = createOptimisticMap<Option, string>({
  name: "options",
  key: (option) => option.name,
  fetch: (ctx) => client.get("/privated/options/list", { signal: ctx.controller.signal }),
  patch: (option, next) => ({ ...option, value: next }),
  request: async (_ctx, option, next) => {
    const result = await client.post("/privated/options/{name}/edit", {
      json: { value: next },
      params: { path: { name: option.name } },
    });

    return { ...option, value: result.value ?? next };
  },
  onError: (_, error) => notifyAboutRestrictRole(error),
  onReject: (_, error) => notifyAboutRestrictRole(error),
});

const options = {
  fetch: optionMap.fetch,
}

const optionsControl = {
  update: action((ctx, name: Option["name"], value: Option["value"]) => {
    const option = ctx.get(optionMap.dataAtom).get(name);
    if (!option) return;

    return optionMap.update(ctx, option, value);
  }, "optionsControl.update"),
}

export const optionsModel = () => ({
  getOptionIsLoading: optionMap.isPending,
  options,
  optionsControl,
  optionsAtom: optionMap.dataAtom,
})
