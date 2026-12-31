import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

class ProfilePage extends StatefulWidget {
  const ProfilePage({super.key, required this.user});
  final User user;

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  bool _following = false;

  void _toggleFollow() => setState(() => _following = !_following);

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new),
          onPressed: () => Navigator.pop(context),
        ),
        actions: [
          IconButton(
            tooltip: 'Share profile',
            icon: const Icon(Icons.ios_share),
            onPressed: () => launchUrl(Uri.parse('https://example.com/u/${widget.user.handle}')),
          ),
          PopupMenuButton<String>(itemBuilder: (_) => const [PopupMenuItem(value: 'block', child: Text('Block'))]),
        ],
      ),
      body: Column(
        children: [
          GestureDetector(
            onTap: () => showDialog(context: context, builder: (_) => PhotoDialog(widget.user.photo)),
            child: CircleAvatar(radius: 48, backgroundImage: NetworkImage(widget.user.photo)),
          ),
          Text(widget.user.name, style: theme.textTheme.titleLarge),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: _toggleFollow,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Icon(_following ? Icons.check : Icons.person_add),
                ),
              ),
              Semantics(
                button: true,
                label: 'Message ${widget.user.name}',
                child: InkWell(onTap: () {}, child: const Icon(Icons.mail_outline)),
              ),
              Tooltip(
                message: 'Call',
                child: IconButton(icon: const Icon(Icons.call), onPressed: () {}),
              ),
            ],
          ),
          GestureDetector(
            onHorizontalDragEnd: (d) => debugPrint('$d'),
            child: const SizedBox(height: 120),
          ),
        ],
      ),
    );
  }
}
