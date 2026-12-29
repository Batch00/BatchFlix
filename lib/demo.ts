import { toast } from "sonner";
import { DEMO_USER_ID, REQUEST_ACCESS_ENABLED } from "./constants";

export { DEMO_USER_ID };

export function isDemoUser(userId: string | undefined): boolean {
  return userId === DEMO_USER_ID;
}

export function demoGuardResponse(): Response {
  return new Response(
    JSON.stringify({
      error: REQUEST_ACCESS_ENABLED
        ? "Demo accounts are read-only. Request access at batch-apps.com to save your own data."
        : "Demo accounts are read-only. See more at batch-apps.com.",
    }),
    { status: 403, headers: { "Content-Type": "application/json" } }
  );
}

export function handleDemoResponse(response: Response): boolean {
  if (response.status === 403) {
    toast.error("Demo accounts are read-only", {
      description: REQUEST_ACCESS_ENABLED
        ? "Request access at batch-apps.com"
        : "See more at batch-apps.com",
    });
    return true;
  }
  return false;
}
