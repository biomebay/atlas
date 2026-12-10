import type { operations } from "../main/schema"

type PermissionResponse = operations["getPrivatedPermissionsListAll"]["responses"] extends {
  200: { content: { "application/json": infer Data } }
} ? Data : never

export type Permission = PermissionResponse["data"][number]["name"]

export const PERMISSION = {
  configPanelRead: "config.panel.read",
  apiKeysList: "api.keys.list",
  optionsRead: "options.read",
  optionsUpdate: "options.update",
  apiKeysControl: "api.keys.control",
  rolesRead: "roles.read",
  dictionariesRead: "dictionaries.read",
  releasesRead: "releases.read",
  economyRead: "economy.read",
  economyWrite: "economy.write",
  historyRead: "history.read",
  anticheatRead: "anticheat.read",
  playersRead: "players.read",
  storeItemRead: "store.item.read",
  contentRead: "content.read",
  rulesRead: "rules.read",
  rulesUpdate: "rules.update",
  contentUpdate: "content.update",
  contentPublish: "content.publish",
  serversRead: "servers.read",
  resourcepackRead: "resourcepack.read",
  resourcepackPublish: "resourcepack.publish",
  metricsRead: "metrics.read",
  serversUpdate: "servers.update",
  landsRead: "lands.read",
  landsCreate: "lands.create",
  landsDelete: "lands.delete",
} as const satisfies Record<string, Permission>
