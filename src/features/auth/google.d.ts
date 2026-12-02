/** The slice of Google Identity Services used by the sign-in button. */
interface GoogleCredentialResponse {
  credential: string;
}

interface Window {
  google?: {
    accounts: {
      id: {
        initialize(options: {
          client_id: string;
          callback: (response: GoogleCredentialResponse) => void;
          auto_select?: boolean;
          ux_mode?: 'popup' | 'redirect';
        }): void;
        renderButton(
          parent: HTMLElement,
          options: {
            type?: 'standard' | 'icon';
            theme?: 'outline' | 'filled_blue' | 'filled_black';
            size?: 'large' | 'medium' | 'small';
            text?: 'signin_with' | 'signup_with' | 'continue_with';
            shape?: 'rectangular' | 'pill';
            width?: number;
            logo_alignment?: 'left' | 'center';
          },
        ): void;
        disableAutoSelect(): void;
      };
    };
  };
}
