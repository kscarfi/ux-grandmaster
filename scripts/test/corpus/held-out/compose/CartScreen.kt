package com.example.shop.cart

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp

@Composable
fun CartScreen(state: CartState, onEvent: (CartEvent) -> Unit, onBack: () -> Unit) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Cart (${state.lines.size})") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null)
                    }
                },
                actions = {
                    IconButton(onClick = { onEvent(CartEvent.Share) }) {
                        Icon(
                            imageVector = Icons.Default.Share,
                            contentDescription = stringResource(R.string.share_cart),
                        )
                    }
                },
            )
        },
    ) { padding ->
        LazyColumn(contentPadding = padding) {
            items(state.lines, key = { it.id }) { line ->
                CartRow(line, onOpen = { onEvent(CartEvent.Open(line.id)) }, onRemove = { onEvent(CartEvent.Remove(line.id)) })
            }
            item {
                TextButton(onClick = { onEvent(CartEvent.AddCoupon) }) {
                    Icon(Icons.Default.Add, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text("Add a coupon")
                }
            }
        }
    }
}

@Composable
private fun CartRow(line: CartLine, onOpen: () -> Unit, onRemove: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onOpen() }
            .padding(16.dp),
    ) {
        AsyncImage(model = line.photo, contentDescription = null, modifier = Modifier.size(56.dp))
        Column(Modifier.weight(1f)) {
            Text(line.title)
            Text(line.price, style = MaterialTheme.typography.bodySmall)
        }
        Icon(
            Icons.Default.Close,
            contentDescription = "Remove ${line.title}",
            modifier = Modifier
                .size(20.dp)
                .clickable(role = Role.Button, onClick = onRemove),
        )
        Icon(Icons.Default.Star, contentDescription = null, modifier = Modifier.size(12.dp))
    }
}
