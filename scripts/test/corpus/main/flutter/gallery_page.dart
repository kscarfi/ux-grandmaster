import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/photo.dart';
import '../state/gallery_state.dart';

class GalleryPage extends StatelessWidget {
  const GalleryPage({super.key, required this.album});

  final Album album;

  @override
  Widget build(BuildContext context) {
    final state = context.watch<GalleryState>();

    return GestureDetector(
      onTap: () => FocusScope.of(context).unfocus(),
      child: Scaffold(
        appBar: AppBar(
          title: Text(album.title),
          actions: [
            IconButton(
              icon: const Icon(Icons.search),
              onPressed: () => showSearch(context: context, delegate: PhotoSearch(state)),
            ),
            IconButton(
              icon: const Icon(Icons.share),
              tooltip: 'Share "${album.title}"',
              onPressed: () => state.share(album),
            ),
            Tooltip(
              message: 'Sort photos',
              child: IconButton(icon: const Icon(Icons.sort), onPressed: state.toggleSort),
            ),
          ],
        ),
        body: GridView.builder(
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 3),
          itemCount: state.photos.length,
          itemBuilder: (context, index) {
            final photo = state.photos[index];
            return InkWell(
              onTap: () => Navigator.of(context).pushNamed('/photo', arguments: photo.id),
              child: Image.network(photo.thumbUrl, fit: BoxFit.cover),
            );
          },
        ),
        bottomNavigationBar: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              GestureDetector(
                onTap: state.selectAll,
                child: const Icon(Icons.select_all),
              ),
              Semantics(
                button: true,
                label: 'Delete selected photos',
                child: Padding(
                  padding: const EdgeInsets.all(8),
                  // Extra wrapper so the ripple is clipped to the circle.
                  child: ClipOval(
                    child: Material(
                      color: Theme.of(context).colorScheme.errorContainer,
                      child: InkWell(
                        onTap: state.deleteSelected,
                        child: const SizedBox(width: 48, height: 48, child: Icon(Icons.delete)),
                      ),
                    ),
                  ),
                ),
              ),
              GestureDetector(
                onHorizontalDragEnd: (details) => state.swipe(details.primaryVelocity ?? 0),
                child: const FilmStrip(),
              ),
              IconButton.filled(onPressed: state.add, icon: const Icon(Icons.add)),
              IconButton(
                onPressed: state.toggleSlideshow,
                icon: Icon(state.playing ? Icons.pause : Icons.play_arrow, semanticLabel: state.playing ? 'Pause' : 'Play'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
