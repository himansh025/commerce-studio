import WorkspaceApp from "./workspace";

export const dynamic = "force-dynamic";

export default function StudioHome() {
  return (
    <WorkspaceApp
      storefront={process.env.STOREFRONT_ORIGIN ?? "http://localhost:3001"}
      allowRegistration={process.env.STUDIO_ALLOW_REGISTRATION === "true"}
    />
  );
}
