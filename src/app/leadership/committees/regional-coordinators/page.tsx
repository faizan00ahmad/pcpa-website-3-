import { redirect } from "next/navigation";

/** The coordinators now have their own page under Leadership. */
export default function RegionalCoordinatorsRedirect() {
  redirect("/leadership/coordinators");
}
