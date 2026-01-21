import React from 'react';
import InstagramPostScreen from './InstagramPostScreen';

interface CreatePostScreenProps {
  onClose?: () => void;
  onSubmit?: (data: any) => void;
}

export default function CreatePostScreen({ onClose, onSubmit }: CreatePostScreenProps) {
  return (
    <InstagramPostScreen
      onClose={onClose || (() => {})}
      onSubmit={onSubmit || (() => {})}
      initialDestination="feed"
    />
  );
}

