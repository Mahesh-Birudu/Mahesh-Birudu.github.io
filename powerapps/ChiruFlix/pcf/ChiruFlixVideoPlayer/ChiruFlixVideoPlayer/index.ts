import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";
import * as ReactDOM from "react-dom";
import { HostedPlayerFrame } from "./components/HostedPlayerFrame";
import type { YouTubePlayerStatus } from "./components/HostedPlayerFrame";

interface ViewInputs {
  videoUrl: string;
  thumbnailUrl: string;
  isActive: boolean;
}

const INITIAL_PLAYER_STATUS: YouTubePlayerStatus = {
  isPlaying: false,
  isMuted: true,
  playerState: "idle",
  playerError: "",
  isReady: false
};

export class ChiruFlixVideoPlayer implements ComponentFramework.StandardControl<IInputs, IOutputs> {
  private container!: HTMLDivElement;
  private notifyOutputChanged!: () => void;
  private lastViewInputs?: ViewInputs;
  private playerStatus: YouTubePlayerStatus = INITIAL_PLAYER_STATUS;

  public init(
    _context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    _state: ComponentFramework.Dictionary,
    container: HTMLDivElement
  ): void {
    this.container = container;
    this.notifyOutputChanged = notifyOutputChanged;
  }

  public updateView(context: ComponentFramework.Context<IInputs>): void {
    const nextInputs: ViewInputs = {
      videoUrl: context.parameters.VideoUrl.raw ?? "",
      thumbnailUrl: context.parameters.ThumbnailUrl.raw ?? "",
      isActive: context.parameters.IsActive.raw === true
    };

    if (
      this.lastViewInputs &&
      this.lastViewInputs.videoUrl === nextInputs.videoUrl &&
      this.lastViewInputs.thumbnailUrl === nextInputs.thumbnailUrl &&
      this.lastViewInputs.isActive === nextInputs.isActive
    ) {
      return;
    }

    this.lastViewInputs = nextInputs;
    ReactDOM.render(
      React.createElement(HostedPlayerFrame, {
        ...nextInputs,
        onPlayerStatusChange: this.handlePlayerStatusChange
      }),
      this.container
    );
  }

  public getOutputs(): IOutputs {
    return {
      IsPlaying: this.playerStatus.isPlaying,
      IsMuted: this.playerStatus.isMuted,
      PlayerState: this.playerStatus.playerState,
      PlayerError: this.playerStatus.playerError,
      IsReady: this.playerStatus.isReady
    };
  }

  public destroy(): void {
    ReactDOM.unmountComponentAtNode(this.container);
  }

  private handlePlayerStatusChange = (status: YouTubePlayerStatus): void => {
    if (
      this.playerStatus.isPlaying === status.isPlaying &&
      this.playerStatus.isMuted === status.isMuted &&
      this.playerStatus.playerState === status.playerState &&
      this.playerStatus.playerError === status.playerError &&
      this.playerStatus.isReady === status.isReady
    ) {
      return;
    }

    this.playerStatus = status;
    this.notifyOutputChanged();
  };
}
