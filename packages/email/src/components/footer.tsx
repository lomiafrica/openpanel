import { Hr, Link, Row, Section, Text } from '@react-email/components';
import React from 'react';

export function Footer({ unsubscribeUrl }: { unsubscribeUrl?: string }) {
  return (
    <>
      <Hr />
      <Section className="w-full p-6">
        <Row>
          <Text className="text-[#B8B8B8] text-xs" style={{ margin: 0 }}>
            lomi.
          </Text>
        </Row>

        {unsubscribeUrl && (
          <Row className="mt-2">
            <Link
              className="text-[#707070] text-[14px]"
              href={unsubscribeUrl}
              title="Unsubscribe"
            >
              Notification preferences
            </Link>
          </Row>
        )}
      </Section>
    </>
  );
}
