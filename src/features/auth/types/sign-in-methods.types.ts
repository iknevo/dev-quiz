export type Provider = "github" | "google";

export type SignInMethods = {
  hasPassword: boolean;
  /** Each configured provider, with the Better Auth account id when it's connected. */
  providers: { provider: Provider; accountId: string | null }[];
};
