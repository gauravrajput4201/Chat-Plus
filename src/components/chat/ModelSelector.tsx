"use client";

import { useEffect } from "react";
import { useModels } from "@/hooks/useModels";
import { useChatStore } from "@/store/chatStore";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Provider } from "@/types";

export function ModelSelector() {
  const { selectedModel, setSelectedModel, selectedProvider, setSelectedProvider, isStreaming } =
    useChatStore();
  const { models, isLoading } = useModels(selectedProvider);

  // Auto-select first model if current selection isn't in the list
  useEffect(() => {
    if (!isLoading && models.length > 0) {
      const exists = models.some((m) => m.id === selectedModel);
      if (!exists) {
        setSelectedModel(models[0].id);
      }
    }
  }, [models, isLoading, selectedModel, setSelectedModel]);

  const handleProviderChange = (value: string) => {
    if (!value) return;
    const provider = value as Provider;
    setSelectedProvider(provider);
    setSelectedModel(provider === "openai" ? "gpt-4o-mini" : "meta-llama/llama-4-scout:free");
  };

  return (
    <div className="flex items-center gap-2">
      <ToggleGroup
        type="single"
        value={selectedProvider}
        onValueChange={handleProviderChange}
        disabled={isStreaming}
      >
        <ToggleGroupItem value="openrouter">OpenRouter</ToggleGroupItem>
        <ToggleGroupItem value="openai">OpenAI</ToggleGroupItem>
      </ToggleGroup>

      <Select
        value={selectedModel}
        onValueChange={setSelectedModel}
        disabled={isStreaming || isLoading}
      >
        <SelectTrigger className="w-[220px]" aria-label="Select AI model">
          <SelectValue placeholder={isLoading ? "Loading..." : "Select model"} />
        </SelectTrigger>
        <SelectContent>
          {models.map((model) => (
            <SelectItem key={model.id} value={model.id}>
              {model.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
