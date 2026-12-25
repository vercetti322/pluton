/** pluton's TUI command  */
export interface PlutonCommand {
  name: string;
  description: string;
  handler: (args: string[], plutonSessionId: string) => void | Promise<void>;
}
