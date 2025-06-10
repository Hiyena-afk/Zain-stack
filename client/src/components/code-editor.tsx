import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Play, Upload } from "lucide-react";

interface CodeEditorProps {
  onSubmit: (code: string, language: string) => void;
  isSubmitting?: boolean;
  problemTitle?: string;
}

const languageTemplates = {
  cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    // Your solution here
    
    return 0;
}`,
  python: `# Your solution here

def main():
    pass

if __name__ == "__main__":
    main()`
};

export default function CodeEditor({ onSubmit, isSubmitting = false, problemTitle = "Problem" }: CodeEditorProps) {
  const [language, setLanguage] = useState("cpp");
  const [code, setCode] = useState(languageTemplates.cpp);
  const [lastSubmission, setLastSubmission] = useState<{
    status: string;
    time: string;
  } | null>(null);

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    setCode(languageTemplates[newLanguage as keyof typeof languageTemplates] || "");
  };

  const handleSubmit = () => {
    if (code.trim()) {
      onSubmit(code, language);
      // Mock last submission update
      setLastSubmission({
        status: "Accepted",
        time: new Date().toLocaleTimeString()
      });
    }
  };

  const runCode = () => {
    // Mock code execution
    console.log("Running code:", code);
    // In a real implementation, this would execute the code with sample input
  };

  return (
    <Card className="h-full">
      <CardHeader className="p-4 border-b">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <Select value={language} onValueChange={handleLanguageChange}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cpp">C++</SelectItem>
                <SelectItem value="python">Python</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm text-gray-500 font-medium">{problemTitle}</span>
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={runCode}
              className="flex items-center"
            >
              <Play className="w-4 h-4 mr-1" />
              Run
            </Button>
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={isSubmitting || !code.trim()}
              className="bg-primary hover:bg-primary/90"
            >
              {isSubmitting ? (
                "Submitting..."
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-1" />
                  Submit
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0 flex-1">
        <Textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="// Write your code here..."
          className="w-full h-64 font-mono text-sm border-0 resize-none focus:ring-0 focus:border-0"
          style={{ minHeight: '400px' }}
        />
      </CardContent>
      
      {lastSubmission && (
        <div className="p-4 border-t bg-gray-50">
          <div className="text-sm text-gray-600 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span>Last submission:</span>
              <Badge 
                className={
                  lastSubmission.status === "Accepted" 
                    ? "bg-green-100 text-green-800" 
                    : "bg-red-100 text-red-800"
                }
              >
                {lastSubmission.status}
              </Badge>
            </div>
            <span className="text-xs text-gray-500">{lastSubmission.time}</span>
          </div>
        </div>
      )}
    </Card>
  );
}
