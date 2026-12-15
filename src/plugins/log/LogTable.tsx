import React, { FC } from 'react';
// ponytail: casts bridge react-virtualized / React 18 JSX type gap; remove when lib upgrades or replaced
import { AutoSizer as AutoSizer_, Column as Column_, Table as Table_ } from 'react-virtualized';
const AutoSizer = AutoSizer_ as unknown as React.FC<any>;
const Table = Table_ as unknown as React.FC<any>;
const Column = Column_ as unknown as React.FC<any>;
import 'react-virtualized/styles.css';
import { css, ClassNames } from '@emotion/react';
import { Theme, useTheme } from '@mui/material';
import { LogMessage, LogLevel } from 'plugins/log/types';

const color = (theme: Theme, hex: string) =>
  theme.palette.mode === 'light'
    ? css`
        background-color: ${hex};
      `
    : css`
        color: ${hex};
      `;

const table = css`
  font-size: 1.15rem;
`;

interface Props {
  messages: LogMessage[];
}

const LogTable: FC<Props> = ({ messages }) => {
  const theme = useTheme();

  return (
    <ClassNames>
      {({ css: cssString }) => {
        const cssMap: Partial<Record<LogLevel, string>> = {
          [LogLevel.Error]: cssString(color(theme, '#f2dede')),
          [LogLevel.Critical]: cssString(color(theme, '#f2dede')),
          [LogLevel.Warning]: cssString(color(theme, '#fcf8e3')),
        };

        return (
          <AutoSizer>
            {({ height, width }: { height: number; width: number }) => {
              let actualWidth = width;
              let actualHeight = height;
              if (process.env.NODE_ENV === 'test') {
                actualWidth = window.innerWidth;
                actualHeight = window.innerHeight;
              }
              return (
                <Table
                  css={table}
                  rowCount={messages.length}
                  rowHeight={24}
                  headerHeight={50}
                  width={actualWidth}
                  height={actualHeight}
                  rowGetter={({ index }: { index: number }) => messages[index]}
                  rowClassName={({ index }: { index: number }) => {
                    const logLevel = messages[index]?.logLevel;
                    return logLevel === undefined ? undefined : cssMap[logLevel];
                  }}
                >
                  <Column label="Time" dataKey="timestamp" width={130} />
                  <Column label="Level" dataKey="logLevel" width={100} />
                  <Column label="Plugin" dataKey="plugin" width={100} />
                  <Column label="Task" dataKey="task" width={100} />
                  <Column label="Message" dataKey="message" width={100} flexGrow={1} />
                </Table>
              );
            }}
          </AutoSizer>
        );
      }}
    </ClassNames>
  );
};

export default LogTable;
