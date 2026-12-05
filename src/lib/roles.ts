/* Who may use which part of the admin panel. No server code here, so tests and screens can share it. */

export type Role = "owner" | "editor" | "office";
export const roles: Role[] = ["owner", "editor", "office"];
export const roleNames: Record<Role, string> = { owner: "Owner (everything)", editor: "Editor (website content)", office: "Office (submissions and members)" };

/** "any": every signed-in person. "owner": settings, accounts and system screens. */
export type Area = "any" | "content" | "office" | "owner";

export const can = (role: Role, area: Area) => area === "any" || role === "owner" || (area === "content" && role === "editor") || (area === "office" && role === "office");
