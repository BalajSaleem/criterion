import { gateway } from "@ai-sdk/gateway";
import {
  customProvider,
  defaultSettingsMiddleware,
  extractReasoningMiddleware,
  wrapLanguageModel,
} from "ai";
import { isTestEnvironment } from "../constants";

const middleware = [extractReasoningMiddleware({ tagName: "think" }), defaultSettingsMiddleware({
            settings: {
              temperature: 0.0,
            },
          })];

export const myProvider = isTestEnvironment
  ? (() => {
      const {
        artifactModel,
        chatModel,
        reasoningModel,
        titleModel,
      } = require("./models.mock");
      return customProvider({
        languageModels: {
          "chat-model": chatModel,
          "chat-model-reasoning": reasoningModel,
          "title-model": titleModel,
          "artifact-model": artifactModel,
        },
      });
    })()
  : customProvider({
      languageModels: {
        "chat-model": wrapLanguageModel({
          model: gateway.languageModel("meta/muse-ember-1.1"),
          middleware,
        }),
        "chat-model-reasoning": wrapLanguageModel({
          model: gateway.languageModel("meta/muse-ember-1.1"),
          middleware,
        }),
        "title-model": gateway.languageModel("meta/muse-ember-1.1"),
        "artifact-model": gateway.languageModel("meta/muse-ember-1.1"),
      },
    });
