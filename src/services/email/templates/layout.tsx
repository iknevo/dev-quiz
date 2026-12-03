import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type * as React from "react";

/**
 * A pixel-flavoured email shell with inline styles only, since email clients
 * ignore stylesheets. It uses the Sweetie 16 night, gold and sky colours.
 */
const colors = {
  night: "#1a1c2c",
  dusk: "#333c57",
  gold: "#ffcd75",
  sky: "#41a6f6",
  white: "#f4f4f4",
  fog: "#94b0c2",
};
const mono = "'Courier New', Courier, monospace";

export function EmailLayout({
  preview,
  title,
  children,
  action,
  footnote,
}: {
  preview: string;
  title: string;
  children: React.ReactNode;
  action: { label: string; href: string };
  footnote: string;
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.night, margin: 0, padding: "32px 0" }}>
        <Container
          style={{
            backgroundColor: colors.dusk,
            border: "4px solid #000000",
            maxWidth: 480,
            padding: 32,
          }}
        >
          <Text
            style={{
              backgroundColor: colors.gold,
              border: "4px solid #000000",
              color: colors.night,
              display: "inline-block",
              fontFamily: mono,
              fontSize: 24,
              fontWeight: 700,
              lineHeight: "40px",
              margin: 0,
              textAlign: "center",
              width: 40,
            }}
          >
            ?
          </Text>
          <Heading
            as="h1"
            style={{
              color: colors.white,
              fontFamily: mono,
              fontSize: 20,
              letterSpacing: 2,
              margin: "24px 0 8px",
              textTransform: "uppercase",
            }}
          >
            {title}
          </Heading>
          <Section style={{ color: colors.white, fontFamily: "Arial, sans-serif", fontSize: 15 }}>
            {children}
          </Section>
          <Button
            href={action.href}
            style={{
              backgroundColor: colors.sky,
              border: "3px solid #000000",
              boxShadow: "4px 4px 0 #000000",
              color: colors.night,
              fontFamily: mono,
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: 2,
              margin: "16px 0",
              padding: "12px 20px",
              textTransform: "uppercase",
            }}
          >
            {action.label}
          </Button>
          <Text style={{ color: colors.fog, fontFamily: "Arial, sans-serif", fontSize: 12 }}>
            Or paste this link into your browser:
            <br />
            <span style={{ wordBreak: "break-all" }}>{action.href}</span>
          </Text>
          <Hr style={{ borderColor: "#566c86", borderStyle: "dashed", margin: "24px 0" }} />
          <Text style={{ color: colors.fog, fontFamily: "Arial, sans-serif", fontSize: 12 }}>
            {footnote}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
