import { Badge } from "@/components/ui/badge";

export default function SkillBadge({ skill }) {
  return (
    <Badge variant="secondary" className="text-sm py-1 px-3">
      {skill}
    </Badge>
  );
}
