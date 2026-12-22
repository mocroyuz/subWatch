import { SubscriptionLogo } from "../dashboard/subscriptionLogos";

interface ServiceLogoProps {
  name: string;
  color: string;
  size?: "sm" | "md";
}

/** Reuses verified brand assets; no generated initials or substitute marks. */
export function ServiceLogo({ name, size = "md" }: ServiceLogoProps) {
  const dimension = size === "sm" ? "!size-6 !rounded-md" : "!size-8 !rounded-md";
  return <SubscriptionLogo name={name} className={dimension} />;
}
