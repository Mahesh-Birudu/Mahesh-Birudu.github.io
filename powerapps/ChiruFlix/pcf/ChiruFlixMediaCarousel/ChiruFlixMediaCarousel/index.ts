import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";
import { MediaCarousel } from "./MediaCarousel";
import type { MediaItem } from "./mediaItems";

interface ViewInputs {
  itemsJson: string;
  isActive: boolean;
}

export class ChiruFlixMediaCarousel implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  private notifyOutputChanged!: () => void;
  private lastViewInputs?: ViewInputs;
  private lastElement?: React.ReactElement;
  private hasActivePreview = false;
  private selectedItemId = "";
  private selectedItemTitle = "";
  private selectedVideoUrl = "";

  public init(
    _context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    _state: ComponentFramework.Dictionary
  ): void {
    this.notifyOutputChanged = notifyOutputChanged;
  }

  public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
    const nextInputs: ViewInputs = {
      itemsJson: context.parameters.ItemsJson.raw ?? "",
      isActive: context.parameters.IsActive.raw === true
    };

    if (
      this.lastViewInputs?.itemsJson === nextInputs.itemsJson &&
      this.lastViewInputs.isActive === nextInputs.isActive &&
      this.lastElement
    ) {
      return this.lastElement;
    }

    this.lastViewInputs = nextInputs;
    this.lastElement = React.createElement(MediaCarousel, {
      ...nextInputs,
      onPreviewActiveChange: this.handlePreviewActiveChange,
      onSelectItem: this.handleSelectItem
    });
    return this.lastElement;
  }

  public getOutputs(): IOutputs {
    return {
      HasActivePreview: this.hasActivePreview,
      SelectedItemId: this.selectedItemId,
      SelectedItemTitle: this.selectedItemTitle,
      SelectedVideoUrl: this.selectedVideoUrl
    };
  }

  public destroy(): void {
    this.lastElement = undefined;
    this.lastViewInputs = undefined;
    this.hasActivePreview = false;
  }

  private handlePreviewActiveChange = (isActive: boolean): void => {
    if (this.hasActivePreview === isActive) {
      return;
    }

    this.hasActivePreview = isActive;
    this.notifyOutputChanged();
  };

  private handleSelectItem = (item: MediaItem): void => {
    this.selectedItemId = item.id;
    this.selectedItemTitle = item.title;
    this.selectedVideoUrl = item.videoUrl;
    this.notifyOutputChanged();
  };
}
