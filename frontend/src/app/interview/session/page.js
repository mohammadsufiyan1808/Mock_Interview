'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { AlertCircle, Mic } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function DeprecatedSessionPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
      <Card className="max-w-md w-full border-border">
        <CardContent className="pt-8 pb-8 flex flex-col items-center text-center gap-6">
          <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-amber-500" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-foreground">Mode Deprecated</h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              The text-based interview mode has been replaced by our new <strong>Smart Voice Interview</strong> experience. This provides a more natural, conversational interview flow.
            </p>
          </div>

          <Button 
            size="lg" 
            className="w-full gap-2 mt-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            onClick={() => router.push('/interview/voice')}
          >
            <Mic className="w-5 h-5" />
            Go To Voice Interview
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
