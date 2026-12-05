"use client";

import React from "react";
import { TimeThemeProvider } from "@/context/TimeThemeContext";
import { GameSettingsProvider } from "@/context/GameSettingsContext";
import { AuthProvider } from "@/context/AuthContext";
import { AuthDialog } from "@/components/auth/AuthDialog";
import { StarryNightBackground } from "@/components/theme/StarryNightBackground";
import { ConfirmProvider } from "@/context/ConfirmContext";
import { Toaster } from "@/components/ui/toast";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <TimeThemeProvider>
        <GameSettingsProvider>
          <ConfirmProvider>
            <Toaster>
              <StarryNightBackground />
              {children}
              <AuthDialog />
            </Toaster>
          </ConfirmProvider>
        </GameSettingsProvider>
      </TimeThemeProvider>
    </AuthProvider>
  );
}
