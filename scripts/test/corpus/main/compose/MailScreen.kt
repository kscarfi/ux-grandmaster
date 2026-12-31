package com.example.mail.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MailScreen(
    viewModel: MailViewModel,
    onOpen: (Mail) -> Unit,
    onBack: () -> Unit,
) {
    val state by viewModel.state.collectAsState()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Inbox") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    IconButton(onClick = { viewModel.search() }) {
                        Icon(
                            imageVector = Icons.Default.Search,
                            contentDescription = null,
                        )
                    }
                    IconButton(
                        onClick = { viewModel.refresh() },
                        modifier = Modifier.semantics { contentDescription = "Refresh" },
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null)
                    }
                },
            )
        },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { viewModel.compose() },
                icon = { Icon(Icons.Default.Edit, contentDescription = null) },
                text = { Text("Compose") },
            )
        },
    ) { padding ->
        LazyColumn(Modifier.padding(padding)) {
            items(state.mails, key = { it.id }) { mail ->
                MailRow(mail = mail, onOpen = { onOpen(mail) }, onStar = { viewModel.star(mail) })
            }
        }
    }
}

@Composable
private fun MailRow(mail: Mail, onOpen: () -> Unit, onStar: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onOpen)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Default.AccountCircle, contentDescription = null, modifier = Modifier.size(40.dp))
        Column(Modifier.weight(1f)) {
            Text(mail.sender, style = MaterialTheme.typography.titleMedium)
            Text(mail.subject, style = MaterialTheme.typography.bodyMedium)
        }
        Box(
            modifier = Modifier
                .size(32.dp)
                .clip(CircleShape)
                .clickable { onStar() },
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                if (mail.starred) Icons.Filled.Star else Icons.Outlined.StarBorder,
                contentDescription = null,
            )
        }
        Icon(
            Icons.Default.MoreVert,
            null,
            Modifier
                .minimumInteractiveComponentSize()
                .clickable(role = Role.Button) { mail.showMenu() },
        )
        // Box(Modifier.size(20.dp).clickable { mail.archive() })
        Box(
            Modifier
                .clickable(role = Role.Button, onClickLabel = "Archive") { mail.archive() }
                .padding(12.dp)
                .size(24.dp),
        ) {
            Icon(Icons.Default.Archive, contentDescription = "Archive")
        }
    }
}
