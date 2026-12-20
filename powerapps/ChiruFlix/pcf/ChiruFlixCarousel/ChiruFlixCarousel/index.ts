import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";
import { MediaCarousel } from "./MediaCarousel";
import type { MediaItem } from "../../ChiruFlixMediaCarousel/ChiruFlixMediaCarousel/mediaItems";

type CarouselAction = "Play" | "MoreInfo";

interface ViewInputs {
  itemsJson: string;
  rowLabel: string;
  isActive: boolean;
}

export class ChiruFlixCarousel implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  private notifyOutputChanged!: () => void;
  private events?: ComponentFramework.Context<IInputs>["events"];
  private lastViewInputs?: ViewInputs;
  private lastElement?: React.ReactElement;
  private isDestroyed = false;
  private hasActivePreview = false;
  private selectedAction = "";
  private selectedItemId = "";
  private selectedItemTitle = "";
  private selectedMovie = "";
  private selectedCategory = "";
  private selectedChannel = "";
  private selectedVideoUrl = "";

  public init(
    _context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    _state: ComponentFramework.Dictionary
  ): void {
    this.notifyOutputChanged = notifyOutputChanged;
    this.isDestroyed = false;
  }

  public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
    this.events = context.events;
    const nextInputs: ViewInputs = {
      itemsJson: context.parameters.ItemsJson.raw ?? "",
      rowLabel: context.parameters.RowLabel.raw ?? "ChiruFlix media",
      isActive: context.parameters.IsActive.raw === true
    };

    if (
      this.lastViewInputs?.itemsJson === nextInputs.itemsJson &&
      this.lastViewInputs.rowLabel === nextInputs.rowLabel &&
      this.lastViewInputs.isActive === nextInputs.isActive &&
      this.lastElement
    ) {
      return this.lastElement;
    }

    this.lastViewInputs = nextInputs;
    this.lastElement = React.createElement(MediaCarousel, {
      ...nextInputs,
      onPreviewActiveChange: this.handlePreviewActiveChange,
      onSelectAction: this.handleSelectAction
    });
    return this.lastElement;
  }

  public getOutputs(): IOutputs {
    return {
      HasActivePreview: this.hasActivePreview,
      SelectedAction: this.selectedAction,
      SelectedItemId: this.selectedItemId,
      SelectedItemTitle: this.selectedItemTitle,
      SelectedMovie: this.selectedMovie,
      SelectedCategory: this.selectedCategory,
      SelectedChannel: this.selectedChannel,
      SelectedVideoUrl: this.selectedVideoUrl
    };
  }

  public destroy(): void {
    this.isDestroyed = true;
    this.events = undefined;
    this.lastElement = undefined;
    this.lastViewInputs = undefined;
    this.hasActivePreview = false;
  }

  private handlePreviewActiveChange = (isActive: boolean): void => {
    if (this.hasActivePreview === isActive || this.isDestroyed) {
      return;
    }

    this.hasActivePreview = isActive;
    this.notifyOutputChanged();
  };

  private handleSelectAction = (action: CarouselAction, item: MediaItem): void => {
    if (this.isDestroyed) {
      return;
    }

    this.selectedAction = action;
    this.selectedItemId = item.id;
    this.selectedItemTitle = item.title;
    this.selectedMovie = item.movie;
    this.selectedCategory = item.category;
    this.selectedChannel = item.channel;
    this.selectedVideoUrl = item.videoUrl;
    this.notifyOutputChanged();
    this.events?.OnAction?.();
  };
}
