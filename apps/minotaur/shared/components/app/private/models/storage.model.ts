import { createStorageModel as createBaseStorageModel } from "@distribate/storage"
import { minotaurStorageApi } from "@/shared/api/storage"

export type { StorageSection } from "@distribate/storage"

/** Minotaur binding of the generic model; other apps pass their own API. */
export const createStorageModel = (name: string) =>
	createBaseStorageModel({ name, api: minotaurStorageApi })
