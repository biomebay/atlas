import { createStorageModel as createBaseStorageModel } from "@distribate/storage"
import { minotaurStorageApi } from "@/shared/api/storage"

export type { StorageSection } from "@distribate/storage"

export const createStorageModel = (name: string) =>
	createBaseStorageModel({ name, api: minotaurStorageApi })
