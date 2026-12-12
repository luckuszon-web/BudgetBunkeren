import { useCountUp } from "@/lib/use-count-up";
import { Money } from "./Money";

/** Et beløb, der tæller op til sin værdi (bruger `Money`, så "skjul beløb" stadig virker). */
export function CountMoney({ value, signed = false, className = "" }: { value: number; signed?: boolean; className?: string }) {
  const v = useCountUp(value);
  return <Money value={Math.round(v)} signed={signed} className={className} />;
}
