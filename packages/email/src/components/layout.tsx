import {
  Body,
  Container,
  Font,
  Html,
  Img,
  Section,
  Tailwind,
} from '@react-email/components';
// biome-ignore lint/style/useImportType: <explanation>
import React from 'react';
import { Footer } from './footer';

type Props = {
  children: React.ReactNode;
  unsubscribeUrl?: string;
};

export function Layout({ children, unsubscribeUrl }: Props) {
  return (
    <Html>
      <Tailwind>
        <head>
          <Font
            fontFamily="Geist"
            fallbackFontFamily="Helvetica"
            webFont={{
              url: 'https://cdn.jsdelivr.net/npm/@fontsource/geist-sans@5.0.1/files/geist-sans-latin-400-normal.woff2',
              format: 'woff2',
            }}
            fontWeight={400}
            fontStyle="normal"
          />

          <Font
            fontFamily="Geist"
            fallbackFontFamily="Helvetica"
            webFont={{
              url: 'https://cdn.jsdelivr.net/npm/@fontsource/geist-sans@5.0.1/files/geist-sans-latin-500-normal.woff2',
              format: 'woff2',
            }}
            fontWeight={500}
            fontStyle="normal"
          />
        </head>
        <Body className="bg-[#fff] my-auto mx-auto font-sans">
          <Container
            className="border-transparent md:border-[#E8E7E1] my-[40px] mx-auto max-w-[600px]"
            style={{ borderStyle: 'solid', borderWidth: 1 }}
          >
            <Section className="p-6">
              <Img
                src={'https://panel.lomi.africa/logo.svg'}
                width="48"
                height="48"
                alt="lomi."
                style={{ borderRadius: 4 }}
              />
            </Section>
            <Section className="p-6">{children}</Section>
            <Footer unsubscribeUrl={unsubscribeUrl} />
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}
