package com.noir.research.workspace;

import com.noir.research.common.SoftDeletable;
import com.noir.research.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;
@Entity
@Table(name = "workspaces")
@Getter
@Setter
@NoArgsConstructor
public class Workspace extends SoftDeletable {

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(nullable = false, length = 7)
    private String color = "#166A76";

    @Column(name = "doc_count", nullable = false)
    private int docCount = 0;

    @Column(name = "chat_count", nullable = false)
    private int chatCount = 0;

    @Column(name = "bytes_used", nullable = false)
    private long bytesUsed = 0L;

    public static Workspace create(UUID ownerId,
                                   String name,
                                   String description) {
        Workspace ws = new Workspace();
        ws.setOwnerId(ownerId);
        ws.setName(name);
        ws.setDescription(description);
        return ws;
    }
}
