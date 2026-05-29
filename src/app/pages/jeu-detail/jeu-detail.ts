// ============================================================================
//  jeu-detail.ts — Page "fiche d'un jeu" (adresse /jeux/:id).
//  Démontre :
//   - lecture d'un PARAMÈTRE d'URL (l'id du jeu) via ActivatedRoute ;
//   - signals + computed (note moyenne calculée) ;
//   - un 2e formulaire réactif (ajouter un avis) ;
//   - navigation retour avec routerLink.
// ============================================================================

import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NexusService } from '../../services/nexus.service';
import type { Avis, JeuDetail as JeuDetailModel, UtilisateurListItem } from '../../models/nexus-models';

@Component({
  selector: 'app-jeu-detail',
  imports: [DatePipe, RouterLink, ReactiveFormsModule],
  templateUrl: './jeu-detail.html',
  styleUrl: './jeu-detail.css',
})
export class JeuDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly nexus = inject(NexusService);
  private readonly fb = inject(FormBuilder);

  readonly jeu = signal<JeuDetailModel | null>(null);
  readonly avis = signal<Avis[]>([]);
  readonly utilisateurs = signal<UtilisateurListItem[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal<string | null>(null);

  private jeuId = 0;

  // computed : la note moyenne, recalculée à partir de la liste des avis.
  readonly noteMoyenne = computed(() => {
    const liste = this.avis();
    if (liste.length === 0) return null;
    return liste.reduce((somme, a) => somme + a.note, 0) / liste.length;
  });

  // Formulaire d'ajout d'avis.
  readonly formAvis = this.fb.group({
    utilisateurId: [null as number | null, Validators.required],
    note: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    commentaire: [''],
  });

  async ngOnInit(): Promise<void> {
    // On lit l'id depuis l'adresse (ex : /jeux/5 -> "5").
    this.jeuId = Number(this.route.snapshot.paramMap.get('id'));
    await this.charger();
  }

  async charger(): Promise<void> {
    this.chargement.set(true);
    this.erreur.set(null);
    try {
      const [jeu, avis, utilisateurs] = await Promise.all([
        this.nexus.obtenirJeu(this.jeuId),
        this.nexus.listerAvisParJeu(this.jeuId),
        this.nexus.listerUtilisateurs(),
      ]);
      this.jeu.set(jeu);
      this.avis.set(avis);
      this.utilisateurs.set(utilisateurs);
    } catch (err) {
      this.erreur.set(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      this.chargement.set(false);
    }
  }

  ageAffiche(pegi: string): string {
    return pegi.replace('PEGI_', '');
  }

  // Ajoute un avis puis recharge la liste.
  async ajouterAvis(): Promise<void> {
    if (this.formAvis.invalid) {
      this.formAvis.markAllAsTouched();
      return;
    }
    const v = this.formAvis.getRawValue();
    try {
      await this.nexus.creerAvis({
        utilisateurId: Number(v.utilisateurId),
        jeuId: this.jeuId,
        note: Number(v.note),
        commentaire: v.commentaire || null,
      });
      this.formAvis.reset({ note: 5 });
      await this.charger();
    } catch (err) {
      // Erreur fréquente : un utilisateur a déjà laissé un avis (contrainte unique).
      this.erreur.set(
        err instanceof Error ? err.message : "Impossible d'ajouter l'avis.",
      );
    }
  }
}
