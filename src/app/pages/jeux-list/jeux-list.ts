// ============================================================================
//  jeux-list.ts — Page "Jeux" : liste + CRUD COMPLET (Créer/Lire/Modifier/Supprimer).
//  Démontre :
//   - signal() / computed() : état réactif + liste filtrée par la recherche ;
//   - un FORMULAIRE RÉACTIF (ReactiveFormsModule + FormBuilder + Validators) ;
//   - @for / @if dans le gabarit ;
//   - composant enfant <app-jeu-card> avec input() / output() ;
//   - navigation vers la fiche détail (routeur).
// ============================================================================

import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { JeuCard } from '../../components/jeu-card/jeu-card';
import { NexusService } from '../../services/nexus.service';
import type { EditeurListItem, Genre, JeuInput, JeuListItem } from '../../models/nexus-models';

@Component({
  selector: 'app-jeux-list',
  imports: [ReactiveFormsModule, JeuCard],
  templateUrl: './jeux-list.html',
  styleUrl: './jeux-list.css',
})
export class JeuxList implements OnInit {
  private readonly nexus = inject(NexusService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  // --- État réactif (signals) ---
  readonly jeux = signal<JeuListItem[]>([]);
  readonly editeurs = signal<EditeurListItem[]>([]);
  readonly genresDisponibles = signal<Genre[]>([]);
  readonly recherche = signal('');
  readonly chargement = signal(true);
  readonly erreur = signal<string | null>(null);
  readonly formulaireVisible = signal(false);
  // Si on modifie un jeu, on garde son id ici ; null = on est en mode création.
  readonly idEnEdition = signal<number | null>(null);

  // Les valeurs possibles de l'enum PEGI (pour la liste déroulante).
  readonly optionsPegi = ['PEGI_3', 'PEGI_7', 'PEGI_12', 'PEGI_16', 'PEGI_18'];

  // --- computed : la liste filtrée selon le texte de recherche. ---
  // Recalculée automatiquement dès que "jeux" ou "recherche" change.
  readonly jeuxFiltres = computed(() => {
    const terme = this.recherche().trim().toLowerCase();
    if (terme === '') return this.jeux();
    return this.jeux().filter(
      (j) =>
        j.titre.toLowerCase().includes(terme) ||
        j.editeurNom.toLowerCase().includes(terme),
    );
  });

  // --- Le FORMULAIRE RÉACTIF. fb.group({...}) décrit les champs et leurs règles. ---
  readonly formulaire = this.fb.group({
    titre: ['', Validators.required], // obligatoire
    prix: [0, [Validators.required, Validators.min(0)]], // obligatoire, >= 0
    dateSortie: ['', Validators.required],
    pegi: ['PEGI_3', Validators.required],
    editeurId: [null as number | null, Validators.required],
    description: [''],
    configRequise: [''],
    // genreIds n'est pas un champ visuel simple : on le gère via des cases à cocher.
    genreIds: [[] as number[]],
  });

  async ngOnInit(): Promise<void> {
    await this.charger();
  }

  // Charge (ou recharge) les jeux, éditeurs et genres depuis le moteur.
  async charger(): Promise<void> {
    this.chargement.set(true);
    this.erreur.set(null);
    try {
      // Promise.all : on lance les 3 chargements en parallèle (plus rapide).
      const [jeux, editeurs, genres] = await Promise.all([
        this.nexus.listerJeux(),
        this.nexus.listerEditeurs(),
        this.nexus.listerGenres(),
      ]);
      this.jeux.set(jeux);
      this.editeurs.set(editeurs);
      this.genresDisponibles.set(genres);
    } catch (err) {
      this.erreur.set(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      this.chargement.set(false);
    }
  }

  // Met à jour le signal de recherche quand on tape dans le champ.
  majRecherche(evenement: Event): void {
    const cible = evenement.target as HTMLInputElement;
    this.recherche.set(cible.value);
  }

  // --- Ouvrir le formulaire en mode CRÉATION (champs vides). ---
  ouvrirCreation(): void {
    this.idEnEdition.set(null);
    this.formulaire.reset({ prix: 0, pegi: 'PEGI_3', genreIds: [] });
    this.formulaireVisible.set(true);
  }

  // --- Ouvrir le formulaire en mode MODIFICATION (champs pré-remplis). ---
  ouvrirEdition(jeu: JeuListItem): void {
    this.idEnEdition.set(jeu.id);
    this.formulaire.setValue({
      titre: jeu.titre,
      prix: jeu.prix,
      // On convertit la Date en texte "AAAA-MM-JJ" pour le champ <input type="date">.
      dateSortie: new Date(jeu.dateSortie).toISOString().slice(0, 10),
      pegi: jeu.pegi,
      editeurId: jeu.editeurId,
      description: jeu.description ?? '',
      configRequise: jeu.configRequise ?? '',
      genreIds: [...jeu.genreIds],
    });
    this.formulaireVisible.set(true);
  }

  annuler(): void {
    this.formulaireVisible.set(false);
  }

  // --- Coche / décoche un genre (relation N:M gérée à la main). ---
  basculerGenre(genreId: number): void {
    const actuels = this.formulaire.controls.genreIds.value ?? [];
    const nouveaux = actuels.includes(genreId)
      ? actuels.filter((id) => id !== genreId) // déjà coché -> on retire
      : [...actuels, genreId]; // pas coché -> on ajoute
    this.formulaire.controls.genreIds.setValue(nouveaux);
  }

  estGenreCoche(genreId: number): boolean {
    return (this.formulaire.controls.genreIds.value ?? []).includes(genreId);
  }

  // --- Enregistrer : CRÉE ou MODIFIE selon le mode. ---
  async enregistrer(): Promise<void> {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched(); // affiche les erreurs de validation
      return;
    }
    const v = this.formulaire.getRawValue();
    // On construit l'objet attendu par le moteur (type JeuInput).
    const donnees: JeuInput = {
      titre: v.titre!,
      prix: Number(v.prix),
      dateSortie: v.dateSortie!,
      pegi: v.pegi!,
      editeurId: Number(v.editeurId),
      description: v.description || null,
      configRequise: v.configRequise || null,
      genreIds: v.genreIds ?? [],
    };
    try {
      const id = this.idEnEdition();
      if (id === null) {
        await this.nexus.creerJeu(donnees); // CRÉATION
      } else {
        await this.nexus.modifierJeu(id, donnees); // MODIFICATION
      }
      this.formulaireVisible.set(false);
      await this.charger(); // on recharge la liste à jour
    } catch (err) {
      this.erreur.set(err instanceof Error ? err.message : "Échec de l'enregistrement.");
    }
  }

  // --- Supprimer un jeu (avec confirmation). ---
  async supprimer(id: number): Promise<void> {
    if (!confirm('Supprimer définitivement ce jeu ?')) return;
    try {
      await this.nexus.supprimerJeu(id);
      await this.charger();
    } catch (err) {
      this.erreur.set(err instanceof Error ? err.message : 'Échec de la suppression.');
    }
  }

  // --- Aller à la fiche détaillée d'un jeu (navigation par le routeur). ---
  voirDetail(id: number): void {
    void this.router.navigate(['/jeux', id]);
  }
}
