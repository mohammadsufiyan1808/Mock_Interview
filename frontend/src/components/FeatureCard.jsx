import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function FeatureCard({ title, description, icon }) {
  return (
    <Card className="border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow">
      <CardHeader>
        {icon}
        <CardTitle className="text-xl">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-base text-muted-foreground">
          {description}
        </CardDescription>
      </CardContent>
    </Card>
  );
}
